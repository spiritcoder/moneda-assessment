import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
    @ApiProperty({ example: 'John Doe', description: 'The name of the SME' })
    name: string;

    @ApiProperty({ example: 'john@example.com', description: 'The email address' })
    email: string;

    @ApiProperty({ example: 'password123', description: 'The registration password' })
    password: string;
}
