import { Controller, Get, Query, Res } from '@nestjs/common';
import { Public } from '@/auth/decorators/public.decorator';
import { Response } from 'express';
import axios from 'axios';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Health & Utilities')
@Controller('health')
export class HealthController {
  @Get()
  @Public()
  @ApiOperation({ summary: 'Check API health status' })
  @ApiResponse({
    status: 200,
    description: 'Returns the health status of the API',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', example: '2023-11-20T12:00:00.000Z' },
      },
    },
  })
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('proxy/image')
  @Public()
  @ApiOperation({ summary: 'Proxy an image from an external URL' })
  @ApiQuery({
    name: 'url',
    description: 'URL of the image to proxy',
    required: true,
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the proxied image',
  })
  @ApiResponse({
    status: 404,
    description: 'Image not found',
  })
  async proxyImage(@Query('url') url: string, @Res() res: Response) {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer' });
      const contentType = response.headers['content-type'];

      res.set('Content-Type', contentType);
      res.set('Access-Control-Allow-Origin', '*'); // Or your specific domain
      return res.send(response.data);
    } catch (error) {
      console.error('Error proxying image:', error);
      return res.status(404).send('Image not found');
    }
  }

  @Get('qr-code')
  @Public()
  @ApiOperation({ summary: 'Generate a QR code' })
  @ApiQuery({
    name: 'data',
    description: 'Data to encode in the QR code',
    required: true,
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns the generated QR code as an image',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate QR code',
  })
  async generateQrCode(@Query('data') data: string, @Res() res: Response) {
    try {
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=50x50&data=${encodeURIComponent(data)}`;
      const response = await axios.get(url, { responseType: 'arraybuffer' });

      res.set('Content-Type', 'image/png');
      res.set('Access-Control-Allow-Origin', '*'); // Or your specific domain
      return res.send(response.data);
    } catch (error) {
      console.error('Error generating QR code:', error);
      return res.status(500).send('Failed to generate QR code');
    }
  }
}
