import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiProperty } from '@nestjs/swagger';

/** User-facing text translated in every Chariot locale (`en` required). */
@Schema({ _id: false })
export class TranslatedLabel {
  @ApiProperty({ example: 'Choose your race' })
  @Prop({ required: true })
  en: string;

  @ApiProperty({ example: 'Choisis ta race', required: false })
  @Prop()
  fr?: string;

  @ApiProperty({ example: 'Elige tu raza', required: false })
  @Prop()
  es?: string;

  @ApiProperty({ example: 'Wähle dein Volk', required: false })
  @Prop()
  de?: string;

  @ApiProperty({ example: 'Escolha sua raça', required: false })
  @Prop()
  pt?: string;

  @ApiProperty({ example: 'Scegli la tua razza', required: false })
  @Prop()
  it?: string;
}

export const TranslatedLabelSchema =
  SchemaFactory.createForClass(TranslatedLabel);
