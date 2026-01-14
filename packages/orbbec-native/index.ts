export interface OrbbecFrame {
  depthData: Uint16Array
  rgbData: Uint8Array
  width: number
  height: number
}

export const getOrbbecVersion = (): string => {
  return "1.0.0-mock"
}

export class OrbbecCamera {
  public async connect(): Promise<boolean> {
    console.log("Mock Orbbec: Connecting...")
    return true
  }

  public async getFrame(): Promise<OrbbecFrame | null> {
    // Return mock frame
    return null
  }
}
