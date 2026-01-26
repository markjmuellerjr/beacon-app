export type RootStackParamList = {
  Home: undefined;
  ReportCapture: { defaultMode?: "photo" | "video" } | undefined;
  ReportDetails: undefined;
  ReportLocation: undefined;
  ReportReviewSubmit: undefined;
  MapFeed: { sortBy?: "distance" } | undefined;
  IncidentPublicDetail: { incidentId: string };
  MySubmissions: undefined;
};
