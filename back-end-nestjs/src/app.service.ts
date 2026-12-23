import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Sistema Online';
  }

  health() {
    return {
      status: 'ok',
      service: 'aie-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
