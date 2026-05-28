import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { TelegramResponse } from './interfaces/telegram.interface';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly botToken = process.env.TELEGRAM_BOT_TOKEN;
  private readonly chatId = process.env.ADMIN_CHANNEL_ID as string;

  constructor(
    private readonly config: ConfigService,
    private readonly httpService: HttpService,
  ) { }

  async sendMessage(message: string) {
    const url = `https://api.telegram.org/${this.botToken}/sendMessage`;
    const body = {
      chat_id: this.chatId,
      text: `\`\`\`json\n${JSON.stringify(message, null, 2)}\n\`\`\``,
      parse_mode: 'MarkdownV2',
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post<TelegramResponse>(url, body, {
          headers: { 'Content-Type': 'application/json' },
        })
      );
      const data = response.data;
      if (!data.ok) {
        this.logger.error('Failed to send message', data);
      }
    } catch (error) {
      this.logger.error('Error sending message', error);
    }
  }
}
