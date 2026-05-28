import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { TelegramResponse } from './interfaces/telegram.interface';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly botToken: string;
  private readonly chatId: string;

  constructor(
    private readonly config: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.botToken = this.config.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
    this.chatId = this.config.getOrThrow<string>('ADMIN_CHANNEL_ID');
  }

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
