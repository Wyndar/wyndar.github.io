export const education = {
  degree: 'B.Tech Applied Geophysics',
  institution: 'Federal University of Technology, Akure',
  dates: '2018-2024',
  classification: 'Second Class Upper Division',
  cgpa: '3.62/5.00',
  publication: {
    citation:
      'Olisa, B. A., and Folaranmi, A. B. (2025). “GeoCalculator, an Application Software for the Determination of Volume of Shale and Formation Water Resistivity from SP Logs.” Scientific Research Journal, 13(4), 1-18.',
    doi: '10.31364/SCIRJ/v13.i04.2025.P04251017',
    href: 'https://doi.org/10.31364/SCIRJ/v13.i04.2025.P04251017',
  },
  computationalWork: {
    title: 'GeoCalculator',
    role: 'Developer and Co-author',
    status: 'Published academic project',
    repository: 'https://github.com/Wyndar/GeoCalculator',
    summary:
      'A Unity and C# scientific application that automates petrophysical calculations derived from spontaneous-potential log data using manual, CSV, TSV, XLSX, and JSON workflows.',
    validation:
      'Validation used nine reservoirs across two wells. The recorded maximum deviation was 7.2464%, and the comparison identified suspected errors in previously published source results.',
  },
} as const;

export const additionalAcademicWork = [
  'Prepared and delivered a seminar on the use of ground-penetrating radar in archaeology using a published case study.',
  'Participated in geological mapping of Igarra, Nigeria.',
] as const;
