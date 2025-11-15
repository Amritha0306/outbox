import { config } from '../config';

export class InterestedDetectorService {
  private keywords: string[];

  constructor() {
    this.keywords = config.interestedDetection.keywords;
  }

  /**
   * Detect if an email contains interested keywords
   * @param subject Email subject
   * @param body Email body
   * @returns true if interested keywords are found, false otherwise
   */
  isInterestedEmail(subject: string, body: string): boolean {
    const textToCheck = `${subject} ${body}`.toLowerCase();
    
    for (const keyword of this.keywords) {
      if (textToCheck.includes(keyword.toLowerCase())) {
        console.log(`🎯 Interested keyword detected: "${keyword}"`);
        return true;
      }
    }
    
    return false;
  }

  /**
   * Get the matched keyword for logging purposes
   * @param subject Email subject
   * @param body Email body
   * @returns The matched keyword or null if none found
   */
  getMatchedKeyword(subject: string, body: string): string | null {
    const textToCheck = `${subject} ${body}`.toLowerCase();
    
    for (const keyword of this.keywords) {
      if (textToCheck.includes(keyword.toLowerCase())) {
        return keyword;
      }
    }
    
    return null;
  }
}