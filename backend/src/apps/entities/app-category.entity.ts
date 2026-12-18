import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('app_categories')
export class AppCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80 })
  name: string;

  @Column({ unique: true, select: false })
  normalizedName: string;
}
