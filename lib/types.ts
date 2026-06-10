export interface Segment {
  id: number;
  from: string; 
  to: string;  
}

export interface ExportRequest {
  filename: string;
  segments: Segment[];
}

export interface ExportResponse {
  downloadUrl: string;
}