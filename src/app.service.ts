import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getApiStatus(): string {
    return 'Merchant Hub API Running';
  }
}
