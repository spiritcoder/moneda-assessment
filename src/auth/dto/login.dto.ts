import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
    @ApiProperty({ example: 'john@example.com', description: 'The email address' })
    email: string;

    @ApiProperty({ example: 'password123', description: 'The login password' })
    password: string;
}
