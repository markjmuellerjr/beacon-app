export type RootStackParamList = {
  Onboarding: undefined;
  Home: undefined;
  ReportCapture: { defaultMode?: "photo" | "video" } | undefined;
  ReportDetails: undefined;
  ReportLocation: undefined;
  ReportReviewSubmit: undefined;
  MapFeed: { sortBy?: "distance" } | undefined;
  IncidentPublicDetail: { incidentId: string };
  MySubmissions: undefined;
  MyData: undefined;
};
