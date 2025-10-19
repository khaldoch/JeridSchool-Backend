import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);
  private readonly apiKey: string;
  private readonly apiUrl: string;
  private readonly model: string;
  private readonly provider: string;

  constructor(private configService: ConfigService) {
    this.provider = this.configService.get<string>('AI_PROVIDER', 'openai');
    this.apiKey = this.configService.get<string>('AI_API_KEY');

    // Set API URL based on provider
    if (this.provider === 'openai') {
      this.apiUrl = this.configService.get<string>(
        'AI_API_URL',
        'https://api.openai.com/v1/chat/completions',
      );
      this.model = this.configService.get<string>('AI_MODEL', 'gpt-3.5-turbo');
    } else if (this.provider === 'deepseek') {
      this.apiUrl = this.configService.get<string>(
        'AI_API_URL',
        'https://api.deepseek.com/v1/chat/completions',
      );
      this.model = this.configService.get<string>('AI_MODEL', 'deepseek-chat');
    } else if (this.provider === 'qwen') {
      this.apiUrl = this.configService.get<string>(
        'AI_API_URL',
        'https://api.qwen.ai/v1/chat/completions',
      );
      this.model = this.configService.get<string>('AI_MODEL', 'qwen-plus');
    } else {
      // Default to OpenAI if provider is not recognized
      this.apiUrl = this.configService.get<string>(
        'AI_API_URL',
        'https://api.openai.com/v1/chat/completions',
      );
      this.model = this.configService.get<string>('AI_MODEL', 'gpt-3.5-turbo');
    }

    if (!this.apiKey) {
      this.logger.warn('AI_API_KEY is not set in environment variables');
    }

    this.logger.log(
      `AI Service initialized with provider: ${this.provider}, model: ${this.model}`,
    );
  }

  /**
   * Generate flashcards using AI API
   * @param topic The topic for flashcard generation
   * @param numCards Number of cards to generate
   * @returns Array of flashcards with front and back text
   */
  async generateFlashcards(
    topic: string,
    numCards: number,
  ): Promise<{ frontText: string; backText: string }[]> {
    if (!this.apiKey) {
      throw new BadRequestException('AI API key is not configured');
    }

    try {
      const prompt = this.createFlashcardPrompt(topic, numCards);
      this.logger.log(
        `Generating flashcards for topic: ${topic} using ${this.provider} provider`,
      );

      const response = await axios.post(
        this.apiUrl,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content:
                'You are a helpful assistant that creates educational flashcards.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      return this.parseFlashcardsFromResponse(response.data);
    } catch (error) {
      this.logger.error(`Error generating flashcards: ${error.message}`);
      if (error.response) {
        this.logger.error(
          `AI API error: ${JSON.stringify(error.response.data)}`,
        );
      }
      throw new BadRequestException(
        `Failed to generate flashcards using ${this.provider}. Please try again later.`,
      );
    }
  }

  /**
   * Create a prompt for flashcard generation
   */
  private createFlashcardPrompt(topic: string, numCards: number): string {
    return `Create ${numCards} educational flashcards about "${topic}". 
    
Each flashcard should have a question on the front and a comprehensive answer on the back.
Format your response as a JSON array with objects containing "frontText" and "backText" properties.

Example format:
[
  {
    "frontText": "What is photosynthesis?",
    "backText": "Photosynthesis is the process by which green plants and some other organisms use sunlight to synthesize foods with the help of chlorophyll."
  },
  {
    "frontText": "What are the reactants of photosynthesis?",
    "backText": "The reactants of photosynthesis are carbon dioxide (CO2), water (H2O), and sunlight energy."
  }
]

Please provide ${numCards} flashcards about ${topic} in this exact JSON format.`;
  }

  /**
   * Parse flashcards from AI API response
   */
  private parseFlashcardsFromResponse(
    response: any,
  ): { frontText: string; backText: string }[] {
    try {
      let content: string;

      // Handle different API response formats
      if (
        this.provider === 'openai' ||
        this.provider === 'deepseek' ||
        this.provider === 'qwen'
      ) {
        // OpenAI, DeepSeek, and Qwen have similar response formats
        content = response.choices[0].message.content;
      } else {
        // Fallback for unknown providers
        this.logger.warn(
          `Unknown provider ${this.provider}, attempting to parse response`,
        );
        if (
          response.choices &&
          response.choices[0] &&
          response.choices[0].message
        ) {
          content = response.choices[0].message.content;
        } else if (response.output) {
          // Some APIs use 'output' field
          content = response.output;
        } else {
          // Last resort, try to find content in the response
          content = JSON.stringify(response);
        }
      }

      this.logger.debug(`Parsing content from ${this.provider} response`);

      // Extract JSON from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        this.logger.warn(
          'Could not extract JSON array from response, trying to parse entire content',
        );
        // Try to parse the entire content as JSON
        try {
          const parsedContent = JSON.parse(content);
          if (Array.isArray(parsedContent)) {
            return this.validateFlashcards(parsedContent);
          }
        } catch (_) {
          throw new Error('Could not extract JSON from response');
        }
      }

      const jsonString = jsonMatch[0];
      const flashcards = JSON.parse(jsonString);

      // Validate the structure
      if (!Array.isArray(flashcards)) {
        throw new Error('Response is not an array');
      }

      return this.validateFlashcards(flashcards);
    } catch (error) {
      this.logger.error(`Error parsing flashcards: ${error.message}`);
      throw new BadRequestException('Failed to parse generated flashcards');
    }
  }

  /**
   * Validate flashcards structure
   */
  private validateFlashcards(
    cards: any[],
  ): { frontText: string; backText: string }[] {
    // Ensure each flashcard has the required properties
    return cards.map((card) => {
      // Handle different property naming conventions
      const frontText =
        card.frontText || card.front_text || card.question || card.front;
      const backText =
        card.backText || card.back_text || card.answer || card.back;

      if (!frontText || !backText) {
        throw new Error('Flashcard missing required properties');
      }

      return {
        frontText,
        backText,
      };
    });
  }
}
