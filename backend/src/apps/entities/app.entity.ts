import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AppCategory } from './app-category.entity.js';

export enum LegacyAppCategory {
  SOCIAL = 'social',
  FINANCES = 'finances',
  UTILITIES = 'utilities',
  PURCHASES = 'purchases',
  MEDIA = 'media',
}

@Entity('apps')
export class App {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  alternateName: string | null;

  @Column({ type: 'text', nullable: true, select: false })
  descriptionMarkdown: string | null;

  @Column()
  icon: string;

  @Column({ type: 'varchar', nullable: true })
  secondaryIcon: string | null;

  @Column({ type: 'varchar', nullable: true })
  s3Key: string | null;

  @Column({
    type: 'enum',
    enum: LegacyAppCategory,
    nullable: true,
  })
  category: LegacyAppCategory | null;

  @ManyToMany(() => AppCategory, { onDelete: 'CASCADE' })
  @JoinTable({ name: 'app_category_assignments' })
  categories: AppCategory[];

  @Column({
    type: 'varchar',
    nullable: true,
  })
  price: string | null;

  @Column({ type: 'integer', nullable: true, update: false })
  sortOrder: number | null;

  @Column({ default: true, select: false })
  isVisible: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'varchar', nullable: true })
  bundleIdentifier: string | null;

  @Column({ type: 'varchar', nullable: true })
  bundleVersion: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  appVersion: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  minimumIosVersion: string | null;
}
