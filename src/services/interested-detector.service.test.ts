import { InterestedDetectorService } from './interested-detector.service';

describe('InterestedDetectorService', () => {
  let detector: InterestedDetectorService;

  beforeEach(() => {
    detector = new InterestedDetectorService();
  });

  describe('isInterestedEmail', () => {
    it('should detect interested keywords in subject', () => {
      const result = detector.isInterestedEmail('I am interested in your product', 'Hello there');
      expect(result).toBe(true);
    });

    it('should detect interested keywords in body', () => {
      const result = detector.isInterestedEmail('Meeting request', "I'm interested in learning more");
      expect(result).toBe(true);
    });

    it('should detect case insensitive keywords', () => {
      const result = detector.isInterestedEmail('INTERESTED', 'COUNT ME IN');
      expect(result).toBe(true);
    });

    it('should return false when no keywords are found', () => {
      const result = detector.isInterestedEmail('Meeting notes', 'Please find the attached document');
      expect(result).toBe(false);
    });

    it('should detect partial matches', () => {
      const result = detector.isInterestedEmail('Subject', 'Yes please send me more information');
      expect(result).toBe(true);
    });
  });

  describe('getMatchedKeyword', () => {
    it('should return the matched keyword', () => {
      const result = detector.getMatchedKeyword('I am interested', 'Hello');
      expect(result).toBe('interested');
    });

    it('should return null when no keyword is found', () => {
      const result = detector.getMatchedKeyword('Meeting', 'Notes');
      expect(result).toBeNull();
    });
  });
});