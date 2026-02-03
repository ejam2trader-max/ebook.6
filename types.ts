
export interface Character {
  id: string;
  name: string;
  description: string;
  visualPrompt: string; // Detailed physical description for image generation
}

export interface StoryPage {
  id: string;
  text: string;
  illustrationPrompt: string;
  imageUrl?: string;
  isGenerating?: boolean;
}

export interface Story {
  title: string;
  author: string;
  characters: Character[];
  pages: StoryPage[];
  theme: string; // e.g., "watercolor", "3d render", "cartoon"
}

export enum CreationStep {
  START = 'START',
  CHARACTERS = 'CHARACTERS',
  STORY_BOARD = 'STORY_BOARD',
  ILLUSTRATE = 'ILLUSTRATE',
  PREVIEW = 'PREVIEW'
}
