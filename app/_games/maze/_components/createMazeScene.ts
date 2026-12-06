import { BaseMazeScene, type MazeSceneConfig } from './BaseMazeScene';
import { MAZE_COLUMNS } from '../mazeThemes';

/** The one maze every maze lesson uses. Its look comes from the registry (see MazeLessonPage). */
export function createMazeScene() {
  const config: MazeSceneConfig = {
    sceneKey: 'MazeScene',
    columns: MAZE_COLUMNS,
  };

  return class MazeScene extends BaseMazeScene {
    constructor() {
      super(config);
    }
  };
}
