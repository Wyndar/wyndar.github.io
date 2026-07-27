import type { ImageMetadata } from 'astro';
import aetherKrafteCaseStudy from '../assets/project-media/aether-krafte/case-study.png';
import aetherKrafteFeature from '../assets/project-media/aether-krafte/feature.png';
import aetherKrafteTechnical from '../assets/project-media/aether-krafte/technical.png';
import duelBreakerCaseStudy from '../assets/project-media/duel-breaker/case-study.png';
import duelBreakerFeature from '../assets/project-media/duel-breaker/feature.png';
import duelBreakerTechnical from '../assets/project-media/duel-breaker/technical.png';
import geoCalculatorCaseStudy from '../assets/project-media/geocalculator/case-study.png';
import geoCalculatorFeature from '../assets/project-media/geocalculator/feature.png';
import geoCalculatorTechnical from '../assets/project-media/geocalculator/technical.png';

export const projectMedia: Readonly<Record<string, ImageMetadata>> = {
  '/src/assets/project-media/aether-krafte/case-study.png': aetherKrafteCaseStudy,
  '/src/assets/project-media/aether-krafte/feature.png': aetherKrafteFeature,
  '/src/assets/project-media/aether-krafte/technical.png': aetherKrafteTechnical,
  '/src/assets/project-media/duel-breaker/case-study.png': duelBreakerCaseStudy,
  '/src/assets/project-media/duel-breaker/feature.png': duelBreakerFeature,
  '/src/assets/project-media/duel-breaker/technical.png': duelBreakerTechnical,
  '/src/assets/project-media/geocalculator/case-study.png': geoCalculatorCaseStudy,
  '/src/assets/project-media/geocalculator/feature.png': geoCalculatorFeature,
  '/src/assets/project-media/geocalculator/technical.png': geoCalculatorTechnical,
};
