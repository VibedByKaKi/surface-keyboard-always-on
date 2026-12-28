// Per-OS helpers. Glyx's HID API only sends output reports; the keep-alive is a *feature* report (ID 0x24,
// payload FF 00 FF 01, 61 bytes), so it goes through a tiny inline script run via `shell.run`.
// The report and the 15 s cadence come from Tim-Gurke/SurfaceBacklightPit (SurfaceHid.cs).
import { shell, glyxWindow } from '@glyx-dev/react';

export type Op = 'probe' | 'pulse' | 'idle';
export interface HelperResult { ok: boolean; detail: string; idleMs?: number }

const LINUX_PY = String.raw`
import sys, glob, os, fcntl, subprocess, re
op = sys.argv[1]
def nodes():
    # every hidraw of 045e:09c0 that declares feature report ID 0x24 (the descriptor holds '85 24')
    for d in sorted(glob.glob('/sys/class/hidraw/hidraw*')):
        try:
            if '0000045E:000009C0' in open(d + '/device/uevent').read().upper() and b'\x85\x24' in open(d + '/device/report_descriptor', 'rb').read():
                yield '/dev/' + os.path.basename(d)
        except OSError:
            pass
def hid(send):
    n = next(nodes(), None)
    if not n:
        print('err:045E:09C0 not found'); return
    if not os.access(n, os.R_OK | os.W_OK):
        print('err:' + n + ' not accessible (install the udev rule from the README)'); return
    if send:
        buf = bytearray(61); buf[:5] = b'\x24\xff\x00\xff\x01'
        fd = os.open(n, os.O_RDWR)
        try:
            fcntl.ioctl(fd, 0xC0004806 | (len(buf) << 16), buf)
        finally:
            os.close(fd)
    print('ok:045E:09C0 / 24')
def idle():
    cmds = [['gdbus', 'call', '--session', '--dest', 'org.gnome.Mutter.IdleMonitor',
             '--object-path', '/org/gnome/Mutter/IdleMonitor/Core',
             '--method', 'org.gnome.Mutter.IdleMonitor.GetIdletime'], ['xprintidle']]
    for c in cmds:
        try:
            m = re.search(r'(\d+)\s*,?\s*\)?\s*$', subprocess.run(c, capture_output=True, text=True, timeout=2).stdout.strip())
            if m:
                print('idle:' + m.group(1)); return
        except Exception:
            pass
    print('idle:-1')
try:
    idle() if op == 'idle' else hid(op == 'pulse')
except Exception as e:
    print('err:' + str(e))
`;

const WINDOWS_PS = String.raw`
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices; using Microsoft.Win32.SafeHandles;
public static class Pit {
  [StructLayout(LayoutKind.Sequential)] struct IfData { public int Size; public Guid G; public int Flags; public IntPtr R; }
  [StructLayout(LayoutKind.Sequential)] struct Last { public uint Size, Time; }
  [DllImport("setupapi.dll", EntryPoint="SetupDiGetClassDevsW", SetLastError=true)] static extern IntPtr GetClassDevs(ref Guid g, IntPtr e, IntPtr p, uint f);
  [DllImport("setupapi.dll", EntryPoint="SetupDiEnumDeviceInterfaces", SetLastError=true)] static extern bool EnumDeviceInterfaces(IntPtr s, IntPtr d, ref Guid g, uint i, ref IfData data);
  [DllImport("setupapi.dll", EntryPoint="SetupDiGetDeviceInterfaceDetailW", SetLastError=true)] static extern bool Detail(IntPtr s, ref IfData d, IntPtr det, uint size, out uint need, IntPtr dev);
  [DllImport("setupapi.dll")] static extern bool SetupDiDestroyDeviceInfoList(IntPtr s);
  [DllImport("kernel32.dll", EntryPoint="CreateFileW", CharSet=CharSet.Unicode, SetLastError=true)] static extern SafeFileHandle Create(string p, uint a, uint s, IntPtr sec, uint c, uint f, IntPtr t);
  [DllImport("hid.dll")] [return: MarshalAs(UnmanagedType.U1)] static extern bool HidD_GetPreparsedData(SafeFileHandle h, out IntPtr p);
  [DllImport("hid.dll")] [return: MarshalAs(UnmanagedType.U1)] static extern bool HidD_FreePreparsedData(IntPtr p);
  [DllImport("hid.dll")] static extern int HidP_GetCaps(IntPtr p, IntPtr caps);
  [DllImport("hid.dll", SetLastError=true)] [return: MarshalAs(UnmanagedType.U1)] static extern bool HidD_SetFeature(SafeFileHandle h, byte[] b, int n);
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Last i);
  public static string Idle() { var i = new Last(); i.Size = (uint)Marshal.SizeOf(typeof(Last)); return GetLastInputInfo(ref i) ? "idle:" + unchecked((uint)Environment.TickCount - i.Time) : "idle:-1"; }
  public static string Hid(bool send) {
    Guid g = new Guid("4d1e55b2-f16f-11cf-88cb-001111000030");
    IntPtr set = GetClassDevs(ref g, IntPtr.Zero, IntPtr.Zero, 0x12);
    if (set == new IntPtr(-1)) return "err:SetupAPI";
    string failure = "err:045E:09C0 not found";
    try {
      for (uint idx = 0; ; idx++) {
        var d = new IfData(); d.Size = Marshal.SizeOf(typeof(IfData));
        if (!EnumDeviceInterfaces(set, IntPtr.Zero, ref g, idx, ref d)) break;
        uint size; Detail(set, ref d, IntPtr.Zero, 0, out size, IntPtr.Zero);
        if (size < 8 || size > 65536) continue;
        IntPtr det = Marshal.AllocHGlobal((int)size); string path = null;
        try { Marshal.WriteInt32(det, IntPtr.Size == 8 ? 8 : 6); uint n; if (Detail(set, ref d, det, size, out n, IntPtr.Zero)) path = Marshal.PtrToStringUni(IntPtr.Add(det, 4)); }
        finally { Marshal.FreeHGlobal(det); }
        if (path == null || path.IndexOf("vid_045e&pid_09c0&col0a#", StringComparison.OrdinalIgnoreCase) < 0) continue;
        using (var h = Create(path, send ? 0xC0000000u : 0u, 3, IntPtr.Zero, 3, 0, IntPtr.Zero)) {
          if (h.IsInvalid) { failure = "err:CreateFile " + Marshal.GetLastWin32Error(); continue; }
          IntPtr p; if (!HidD_GetPreparsedData(h, out p)) { failure = "err:HidD_GetPreparsedData"; continue; }
          IntPtr caps = Marshal.AllocHGlobal(64); int len;
          try { if (HidP_GetCaps(p, caps) != 0x110000) { failure = "err:HidP_GetCaps"; continue; } len = (ushort)Marshal.ReadInt16(caps, 8); }
          finally { Marshal.FreeHGlobal(caps); HidD_FreePreparsedData(p); }
          if (len != 61) { failure = "err:unexpected feature report length " + len; continue; }
          if (!send) return "ok:045E:09C0 / FF05:0050";
          var r = new byte[61]; r[0] = 0x24; r[1] = 0xFF; r[2] = 0x00; r[3] = 0xFF; r[4] = 0x01;
          if (HidD_SetFeature(h, r, r.Length)) return "ok:045E:09C0 / 24";
          failure = "err:HidD_SetFeature " + Marshal.GetLastWin32Error();
        }
      }
      return failure;
    } finally { SetupDiDestroyDeviceInfoList(set); }
  }
}
'@
`;

export const platform = (): 'windows' | 'macos' | 'linux' | 'unknown' => glyxWindow.platform();
export const supported = () => platform() === 'linux' || platform() === 'windows';

export async function runHelper(op: Op): Promise<HelperResult> {
  try {
    const p = platform();
    let out: { stdout: string; stderr: string; exitCode: number };
    if (p === 'linux') out = await shell.run('python3', ['-I', '-c', LINUX_PY, op], { timeoutMs: 8000 });
    else if (p === 'windows') {
      const call = op === 'idle' ? '[Pit]::Idle()' : `[Pit]::Hid($${op === 'pulse'})`;
      out = await shell.run('powershell', ['-NoProfile', '-NonInteractive', '-Command', WINDOWS_PS + call], { timeoutMs: 15000 });
    } else return { ok: false, detail: 'unsupported platform' };
    const line = String(out.stdout).trim().split('\n').pop() ?? '';
    if (line.startsWith('idle:')) return { ok: true, detail: '', idleMs: Number(line.slice(5)) };
    if (line.startsWith('ok:')) return { ok: true, detail: line.slice(3) };
    return { ok: false, detail: line.startsWith('err:') ? line.slice(4) : (String(out.stderr).trim() || `exit ${out.exitCode}`) };
  } catch (e: any) {
    return { ok: false, detail: String(e?.message ?? e) };
  }
}
