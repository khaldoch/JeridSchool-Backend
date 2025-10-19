import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateEtablissementDto } from './dto/create-etablissement.dto';
import { UpdateEtablissementDto } from './dto/update-etablissement.dto';
import { Etablissement } from './entities/etablissement.entity';
import { TeacherService } from '../user-managment/teacher/teacher.service';
import { AdminService } from '../user-managment/admin/admin.service';
import { StudentService } from '../user-managment/student/student.service';
import { SuperAdminService } from '../user-managment/super-admin/super-admin.service';
import { CardTemplate } from '../card-template/entities/card-template.entity';
import { EtablissementDTO } from './dto/etablissement.dto';
import { PublicEtablissementInfoDto } from './dto/public-etablissement-info.dto';

@Injectable()
export class EtablissementService {
  constructor(
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
    @InjectRepository(CardTemplate)
    private readonly cardTemplateRepository: Repository<CardTemplate>,
    @Inject(forwardRef(() => TeacherService))
    private readonly teacherService: TeacherService,
    @Inject(forwardRef(() => AdminService))
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    private readonly adminService: AdminService, // Kept for potential future use
    @Inject(forwardRef(() => StudentService))
    private readonly studentService: StudentService,
    @Inject(forwardRef(() => SuperAdminService))
    private readonly superAdminService: SuperAdminService,
  ) {}

  async create(
    createEtablissementDto: CreateEtablissementDto,
  ): Promise<Etablissement> {
    console.log('Creating establishment with data:', createEtablissementDto);

    const {
      // These IDs are no longer used directly but kept for backward compatibility
      // adminIds,
      // teacherIds,
      // studentIds,
      superAdminId,
      ...etablissementData
    } = createEtablissementDto;

    // Create the base etablissement entity
    const etablissement =
      this.etablissementRepository.create(etablissementData);

    // Initialize stats object if not provided
    if (!etablissement.stats) {
      etablissement.stats = {
        students: 0,
        teachers: 0,
        courses: 0,
        awards: 0,
      };
    }

    // If URL is provided, normalize it
    if (etablissement.url) {
      etablissement.url = etablissement.url.trim().toLowerCase();
    }

    if (!superAdminId) {
      throw new BadRequestException(
        "superAdminId is required to create an Etablissement. The controller must pass the current user's ID as superAdminId.",
      );
    }

    console.log('Setting superAdminId from JWT token:', superAdminId);

    try {
      // Get the SuperAdminProfile from the SuperAdmin wrapper
      const superAdminProfile =
        await this.superAdminService.findProfileByUserId(superAdminId);

      if (!superAdminProfile) {
        console.warn(
          `SuperAdminProfile for user ID "${superAdminId}" not found, creating establishment without profile reference`,
        );
      } else {
        // Only set the superAdminProfile if it exists
        etablissement.superAdminProfile = superAdminProfile;

        // Also set the superAdminProfileId directly to avoid ORM issues
        etablissement.superAdminProfileId = superAdminProfile.id;
      }

      // Fix array format for PostgreSQL
      // PostgreSQL expects arrays in the format '{value1,value2,value3}'
      if (Array.isArray(etablissement.galleryImages)) {
        // TypeORM should handle this automatically, but we'll ensure it's in the right format
        console.log('Gallery images before:', etablissement.galleryImages);

        // Make sure it's properly formatted for PostgreSQL
        if (typeof etablissement.galleryImages === 'string') {
          try {
            etablissement.galleryImages = JSON.parse(
              etablissement.galleryImages as string,
            );
          } catch (e) {
            // If it's not valid JSON, try to split it
            if (typeof etablissement.galleryImages === 'string') {
              etablissement.galleryImages = (
                etablissement.galleryImages as string
              ).split(',');
            }
          }
        }

        console.log('Gallery images after:', etablissement.galleryImages);
      }

      // Fix services array format
      if (Array.isArray(etablissement.services)) {
        console.log('Services before:', etablissement.services);

        // Make sure it's properly formatted for PostgreSQL
        if (typeof etablissement.services === 'string') {
          try {
            etablissement.services = JSON.parse(
              etablissement.services as string,
            );
          } catch (e) {
            // If it's not valid JSON, try to split it
            if (typeof etablissement.services === 'string') {
              etablissement.services = (etablissement.services as string).split(
                ',',
              );
            }
          }
        }

        console.log('Services after:', etablissement.services);
      }

      // Use a raw query to insert the establishment with properly formatted arrays
      const result = await this.etablissementRepository.manager.query(
        `INSERT INTO etablissement (
          "name", "address", "logo", "url", "CMSContent", "description",
          "heroImage", "galleryImages", "contactEmail", "contactPhone",
          "socialLinks", "stats", "services", "superAdminProfileId", "isActive"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        ) RETURNING *`,
        [
          etablissement.name,
          etablissement.address,
          etablissement.logo,
          etablissement.url,
          etablissement.CMSContent,
          etablissement.description,
          etablissement.heroImage,
          Array.isArray(etablissement.galleryImages)
            ? `{${etablissement.galleryImages.map((img) => `"${img}"`).join(',')}}`
            : null,
          etablissement.contactEmail,
          etablissement.contactPhone,
          etablissement.socialLinks
            ? JSON.stringify(etablissement.socialLinks)
            : null,
          etablissement.stats ? JSON.stringify(etablissement.stats) : null,
          Array.isArray(etablissement.services)
            ? `{${etablissement.services.map((svc) => `"${svc}"`).join(',')}}`
            : null,
          superAdminProfile ? superAdminProfile.id : null,
          etablissement.isActive === undefined ? true : etablissement.isActive,
        ],
      );

      if (result && result.length > 0) {
        // Convert the raw result to an Etablissement entity
        const savedEtablissement = new Etablissement();
        Object.assign(savedEtablissement, result[0]);

        // Parse JSON fields
        if (typeof savedEtablissement.socialLinks === 'string') {
          try {
            savedEtablissement.socialLinks = JSON.parse(
              savedEtablissement.socialLinks,
            );
          } catch (e) {
            savedEtablissement.socialLinks = {};
          }
        }

        if (typeof savedEtablissement.stats === 'string') {
          try {
            savedEtablissement.stats = JSON.parse(savedEtablissement.stats);
          } catch (e) {
            savedEtablissement.stats = {};
          }
        }

        // Create default card template for the new establishment
        try {
          await this.createDefaultCardTemplate(savedEtablissement.id, savedEtablissement.name, savedEtablissement.logo);
          console.log(`✅ Default card template created for establishment ${savedEtablissement.id}`);
        } catch (error) {
          console.error('❌ Error creating default card template:', error);
          // Don't fail establishment creation if card template creation fails
        }

        return savedEtablissement;
      } else {
        throw new Error(
          'Failed to create establishment: No result returned from database',
        );
      }
    } catch (error) {
      console.error('Error creating establishment:', error);
      throw new Error(`Failed to create establishment: ${error.message}`);
    }
  }

  async findAll(): Promise<EtablissementDTO[]> {
    const etablissements = await this.etablissementRepository.find({
      select: ['id', 'name', 'address', 'logo', 'url', 'isActive'],
    });
    return etablissements.map((etablissement) => {
      const { id, name, address, logo, url, isActive } = etablissement;
      return { id, name, address, logo, url, isActive };
    });
  }

  async findOne(id: string): Promise<Etablissement> {
    const etablissement = await this.etablissementRepository.findOne({
      where: { id },
      relations: ['superAdminProfile'],
    });

    if (!etablissement) {
      throw new NotFoundException(`Establishment with ID "${id}" not found`);
    }

    return etablissement;
  }

  async update(
    id: string,
    updateEtablissementDto: UpdateEtablissementDto,
  ): Promise<Etablissement> {
    const {
      // These IDs are no longer used directly but kept for backward compatibility
      // adminIds,
      // teacherIds,
      // studentIds,
      superAdminId,
      ...updateData
    } = updateEtablissementDto;

    console.log(`🔄 Updating establishment ${id} with data:`, updateData);

    const etablissement = await this.findOne(id);

    // Track if name or logo is being changed
    const nameChanged = updateData.name !== undefined && etablissement.name !== updateData.name;
    const logoChanged = updateData.logo !== undefined && etablissement.logo !== updateData.logo;

    console.log(`📊 Change detection:`);
    console.log(`  - Name changed: ${nameChanged} (${etablissement.name} -> ${updateData.name})`);
    console.log(`  - Logo changed: ${logoChanged} (${etablissement.logo} -> ${updateData.logo})`);

    // We'll handle relationships after saving the etablissement
    // This is because we need to update the profile entities with the etablissement ID
    // rather than trying to assign wrapper classes to profile arrays

    if (superAdminId) {
      const superAdmin = await this.superAdminService.findOne(superAdminId);
      if (!superAdmin) {
        throw new BadRequestException(
          `SuperAdmin with ID "${superAdminId}" not found`,
        );
      }

      try {
        // Get the SuperAdminProfile from the SuperAdmin wrapper
        const superAdminProfile =
          await this.superAdminService.findProfileByUserId(superAdminId);

        if (!superAdminProfile) {
          console.warn(
            `SuperAdminProfile for user ID "${superAdminId}" not found, updating establishment without profile reference`,
          );
        } else {
          // Only set the superAdminProfile if it exists
          etablissement.superAdminProfile = superAdminProfile;
        }
      } catch (error) {
        console.error('Error finding SuperAdminProfile:', error);
        // Continue without setting superAdminProfile
      }
    }

    // Update other fields
    Object.assign(etablissement, updateData);

    // Save the updated establishment
    const updatedEtablissement = await this.etablissementRepository.save(etablissement);
    console.log(`✅ Establishment ${id} saved successfully`);

    // If name or logo changed, refresh the card template to update establishment data
    if (nameChanged || logoChanged) {
      console.log(`🔄 Establishment ${id} updated - refreshing card template`);
      console.log(`📝 Changes: Name changed: ${nameChanged}, Logo changed: ${logoChanged}`);
      
      try {
        await this.refreshCardTemplate(id);
        console.log(`✅ Successfully refreshed card template for establishment ${id}`);
      } catch (error) {
        console.error('❌ Error refreshing card template:', error);
        // Don't fail the establishment update if card template refresh fails
      }
    } else {
      console.log(`ℹ️  No name/logo changes detected - skipping card template refresh`);
    }

    return updatedEtablissement;
  }

  /**
   * Refresh card template to trigger automatic update of establishment data
   * This updates hardcoded establishment name and logo in the HTML config
   */
  private async refreshCardTemplate(etablissementId: string): Promise<void> {
    try {
      console.log(`🔍 Starting card template refresh for establishment ${etablissementId}`);
      
      // Find the card template for this establishment
      const template = await this.cardTemplateRepository.findOne({
        where: { etablissementId },
      });

      if (!template) {
        console.log(`⚠️  No card template found for establishment ${etablissementId} - nothing to refresh`);
        return;
      }

      console.log(`📄 Found card template ${template.id} for establishment ${etablissementId}`);

      // Get the updated establishment data
      const establishment = await this.etablissementRepository.findOne({
        where: { id: etablissementId },
      });

      if (!establishment) {
        console.log(`❌ Establishment ${etablissementId} not found`);
        return;
      }

      console.log(`🏫 Establishment data: name="${establishment.name}", logo="${establishment.logo}"`);

      // Update the HTML config with new establishment data
      let htmlConfig = template.config.html;
      const originalHtml = htmlConfig;

      console.log(`📝 Template config keys:`, Object.keys(template.config));
      console.log(`📝 Has HTML config:`, !!htmlConfig);

      if (htmlConfig && typeof htmlConfig === 'string') {
        console.log(`🔧 Updating template HTML for establishment: ${establishment.name}`);
        console.log(`📏 Original HTML length: ${htmlConfig.length}`);
        
        // More specific replacement for establishment name in headings
        // This targets the specific pattern from your Postman response
        htmlConfig = htmlConfig.replace(
          /(<h[1-6][^>]*>)([^<{]+?)(<\/h[1-6]>)/gi,
          (match, openTag, content, closeTag) => {
            const trimmedContent = content.trim();
            console.log(`🔍 Found heading: "${trimmedContent}"`);
            
            // Skip if it's already the correct name, contains variables, or looks like UI text
            if (trimmedContent === establishment.name || 
                trimmedContent.includes('{') || 
                trimmedContent.includes('STUDENT') || 
                trimmedContent.includes('TEACHER') || 
                trimmedContent.includes('ADMIN') ||
                trimmedContent.includes('ID') ||
                trimmedContent.length < 2) {
              console.log(`⏭️  Skipping heading: "${trimmedContent}" (matches skip conditions)`);
              return match;
            }
            
            console.log(`🔄 Replacing establishment name: "${trimmedContent}" -> "${establishment.name}"`);
            return `${openTag}${establishment.name}${closeTag}`;
          }
        );

        // Replace logo URLs if establishment logo is provided
        if (establishment.logo) {
          console.log(`🖼️  Updating logo URLs to: ${establishment.logo}`);
          htmlConfig = htmlConfig.replace(
            /(<img[^>]+src=["'])([^"']*cdn\.jeridschool\.tech[^"']*)(["'][^>]*>)/gi,
            (match, prefix, oldUrl, suffix) => {
              console.log(`🔍 Found logo URL: ${oldUrl}`);
              
              // Only replace if it's not a user avatar or QR code
              if (!oldUrl.includes('{userAvatar}') && !oldUrl.includes('qrserver')) {
                console.log(`🔄 Replacing logo URL: ${oldUrl} -> ${establishment.logo}`);
                return `${prefix}${establishment.logo}${suffix}`;
              } else {
                console.log(`⏭️  Skipping URL (user avatar or QR code): ${oldUrl}`);
              }
              return match;
            }
          );
        }

        console.log(`📏 Updated HTML length: ${htmlConfig.length}`);
        console.log(`🔍 HTML changed: ${htmlConfig !== originalHtml}`);

        // Only save if something actually changed
        if (htmlConfig !== originalHtml) {
          console.log(`💾 Saving updated template config...`);
          
          template.config = {
            ...template.config,
            html: htmlConfig
          };

          await this.cardTemplateRepository.save(template);
          console.log(`✅ Card template ${template.id} updated with new establishment data`);
        } else {
          console.log(`ℹ️  No changes needed in template ${template.id}`);
        }
      } else {
        console.log(`⚠️  No HTML config found in template ${template.id}`);
        console.log(`🔍 Config structure:`, JSON.stringify(template.config, null, 2));
      }
      
    } catch (error) {
      console.error('❌ Error refreshing card template:', error);
      throw error;
    }
  }

  async getPublicInfo(id: string): Promise<PublicEtablissementInfoDto> {
    const etablissement = await this.etablissementRepository.findOne({
      where: { id },
      select: ['id', 'name', 'logo'],
    });

    if (!etablissement) {
      throw new NotFoundException(`Establishment with ID "${id}" not found`);
    }

    return {
      id: etablissement.id,
      name: etablissement.name,
      logo: etablissement.logo,
    };
  }

  async getPublicInfoByUrl(url: string): Promise<PublicEtablissementInfoDto> {
    if (!url || url.trim() === '') {
      throw new BadRequestException(
        'URL parameter is required and cannot be empty',
      );
    }

    // Normalize the URL (trim whitespace, convert to lowercase)
    const normalizedUrl = url.trim().toLowerCase();

    const etablissement = await this.etablissementRepository.findOne({
      where: { url: normalizedUrl, isActive: true },
      select: ['id', 'name', 'logo'],
    });

    if (!etablissement) {
      throw new NotFoundException(
        `Establishment with URL "${url}" not found or is not active`,
      );
    }

    return {
      id: etablissement.id,
      name: etablissement.name,
      logo: etablissement.logo,
    };
  }

  async remove(id: string): Promise<void> {
    const result = await this.etablissementRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Establishment with ID "${id}" not found`);
    }
  }

  /**
   * Updates the stats field of an establishment with actual counts from the database
   * @param id The ID of the establishment to update stats for
   * @returns The updated establishment with current stats
   */
  async updateStats(id: string): Promise<Etablissement> {
    const etablissement = await this.findOne(id);

    // Count students
    const studentsCount = await this.studentService.countByEtablissement(id);

    // Count teachers
    const teachersCount = await this.teacherService.countByEtablissement(id);

    // Get subjects count (as courses)
    const subjectsCount =
      await this.teacherService.countSubjectsByEtablissement(id);

    // Update the stats object
    etablissement.stats = {
      ...etablissement.stats,
      students: studentsCount,
      teachers: teachersCount,
      courses: subjectsCount,
      // Keep awards as is or set to 0 if not present
      awards: etablissement.stats?.awards || 0,
    };

    // Save the updated establishment
    return this.etablissementRepository.save(etablissement);
  }

  async findBySuperAdmin(superAdminId: string): Promise<EtablissementDTO[]> {
    try {
      // Get the SuperAdminProfile
      const superAdminProfile =
        await this.superAdminService.findProfileByUserId(superAdminId);
      if (!superAdminProfile) {
        console.log('No SuperAdminProfile found for user ID:', superAdminId);
        return []; // Return empty array if no profile found
      }

      // Use a raw query to avoid ORM issues
      const etablissements = await this.etablissementRepository.manager.query(
        `
        SELECT e.id, e.name, e.address, e.logo, e.url, e."isActive"
        FROM etablissement e
        WHERE e."superAdminProfileId" = $1
        `,
        [superAdminProfile.id],
      );

      return etablissements.map((etablissement) => {
        const { id, name, address, logo, url, isActive } = etablissement;
        return {
          id,
          name,
          address,
          logo,
          url,
          isActive: isActive === true || isActive === 'true',
        };
      });
    } catch (error) {
      console.error('Error in findBySuperAdmin:', error);
      return []; // Return empty array on error
    }
  }

  async findByUrl(url: string): Promise<Etablissement> {
    console.log(`[DEBUG] Finding establishment with URL: ${url}`);

    if (!url || url.trim() === '') {
      throw new BadRequestException(
        'URL parameter is required and cannot be empty',
      );
    }

    // Normalize the URL (trim whitespace, convert to lowercase)
    const normalizedUrl = url.trim().toLowerCase();
    console.log(`[DEBUG] Normalized URL: ${normalizedUrl}`);

    try {
      // First, log all establishments to see what's available
      const allEstablishments = await this.etablissementRepository.find({
        select: ['id', 'name', 'url', 'isActive'],
      });
      console.log('[DEBUG] All establishments:', allEstablishments);

      const etablissement = await this.etablissementRepository.findOne({
        where: { url: normalizedUrl },
        relations: ['superAdminProfile'],
      });

      if (!etablissement) {
        console.log(
          `[DEBUG] No establishment found with URL "${normalizedUrl}"`,
        );
        throw new NotFoundException(
          `Establishment with URL "${url}" not found in database`,
        );
      }

      console.log(
        `[DEBUG] Found establishment: ${etablissement.name}, active: ${etablissement.isActive}`,
      );
      return etablissement;
    } catch (error) {
      console.error(`[DEBUG] Error in findByUrl for "${url}":`, error.message);
      console.error('[DEBUG] Full error:', error);

      // Rethrow the error to be handled by the controller
      throw error;
    }
  }

  /**
   * Creates a default card template for a new establishment.
   * This template includes placeholders for the establishment name and logo.
   * @param etablissementId The ID of the new establishment.
   * @param establishmentName The name of the new establishment.
   * @param establishmentLogo The logo URL of the new establishment.
   */
  private async createDefaultCardTemplate(
    etablissementId: string,
    establishmentName: string,
    establishmentLogo: string,
  ): Promise<void> {
    const defaultTemplate = {
      name: 'Modern Vertical Premium',
      description: 'Stunning vertical design with glassmorphism effects and premium gradients',
      previewImageUrl: '/preview/modern-vertical',
      config: {
        html: `
        <div style="width: 280px; height: 420px; background: linear-gradient(135deg, #0f172a 0%, #581c87 50%, #0f172a 100%); border-radius: 16px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25); overflow: hidden; position: relative; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          
          <!-- Background Pattern -->
          <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; opacity: 0.1;">
            <div style="position: absolute; top: 40px; right: 40px; width: 128px; height: 128px; border-radius: 50%; background: rgba(255, 255, 255, 0.1);"></div>
            <div style="position: absolute; bottom: 80px; left: 32px; width: 96px; height: 96px; border-radius: 50%; background: rgba(255, 255, 255, 0.1);"></div>
          </div>

          <!-- Header with Logo and QR Code -->
          <div style="position: relative; z-index: 10; padding: 20px; display: flex; justify-content: space-between; align-items: flex-start;">
            <!-- Logo and Establishment Name -->
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 40px; height: 40px; border-radius: 12px; background: linear-gradient(135deg, #60a5fa, #a855f7); padding: 2px;">
                <div style="width: 100%; height: 100%; border-radius: 10px; background: white; display: flex; align-items: center; justify-content: center;">
                  <img src="${establishmentLogo}" alt="Logo" style="width: 100%; height: 100%; object-fit: contain; border-radius: 10px;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                  <div style="color: #7c3aed; font-weight: bold; font-size: 12px; display: none;">${establishmentName ? establishmentName.substring(0, 2).toUpperCase() : 'UN'}</div>
                </div>
              </div>
              <div>
                <h2 style="color: white; font-weight: bold; font-size: 14px; margin: 0; line-height: 1.2;">${establishmentName}</h2>
                <p style="color: #c4b5fd; font-size: 10px; font-weight: 500; letter-spacing: 1px; margin: 0;">STUDENT ID</p>
              </div>
            </div>
            
            <!-- QR Code -->
            <div style="background: white; border-radius: 6px; padding: 6px;">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=https://www.jeridschool.tech/public/card/{user.id}&margin=2&ecc=M" alt="QR Code" style="width: 50px; height: 50px; display: block;" />
            </div>
          </div>

          <!-- Profile Section -->
          <div style="position: relative; z-index: 10; padding: 0 24px; text-align: center;">
            <div style="width: 96px; height: 96px; margin: 0 auto 16px; border-radius: 50%; background: linear-gradient(135deg, #60a5fa, #a855f7); padding: 4px;">
              <div style="width: 100%; height: 100%; border-radius: 50%; overflow: hidden; background: white;">
                <img src="{userAvatar}" alt="{user.firstname} {user.lastname}" style="width: 100%; height: 100%; object-fit: cover;" />
              </div>
            </div>
            <h3 style="color: white; font-weight: bold; font-size: 20px; margin: 0 0 4px 0;">{user.firstname} {user.lastname}</h3>
            <p style="color: #c4b5fd; font-size: 14px; margin: 0 0 8px 0;">{user.role}</p>
            <p style="color: #c4b5fd; font-size: 12px; margin: 0 0 4px 0;">{user.email}</p>
            <p style="color: #c4b5fd; font-size: 12px; margin: 0 0 4px 0;">{user.address}</p>
            <p style="color: #c4b5fd; font-size: 12px; margin: 0 0 8px 0;">{user.phone}</p>
            
          </div>

          

          <!-- Bottom Accent -->
          <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, #60a5fa, #a855f7, #ec4899);"></div>
        </div>
      `,
      },
    };

    const newCardTemplate = this.cardTemplateRepository.create({
      name: defaultTemplate.name,
      description: defaultTemplate.description,
      previewImageUrl: defaultTemplate.previewImageUrl,
      config: defaultTemplate.config,
      etablissementId,
    });

    await this.cardTemplateRepository.save(newCardTemplate);
    console.log(`✅ Default card template created for establishment ${etablissementId}`);
  }
}
