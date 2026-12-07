<#
  WorkBills — Native Windows 10/11 File & Folder Dialogs
  Supports:
    -Mode folder   : Vista+ IFileOpenDialog with FOS_PICKFOLDERS (Modern Explorer folder picker)
    -Mode logo     : Modern OpenFileDialog filtered to image formats
    -Mode save-html: Modern SaveFileDialog for HTML exports
    -Mode save-pdf : Modern SaveFileDialog for PDF exports
    -Mode save-json: Modern SaveFileDialog for JSON backup exports
    -Mode open-json: Modern OpenFileDialog for JSON backup imports
#>
param(
  [ValidateSet("folder", "logo", "save-html", "save-pdf", "save-json", "open-json")]
  [string]$Mode = "folder",
  [string]$InitialDir = "",
  [string]$DefaultFileName = "",
  [string]$Title = "",
  [switch]$CompileOnly
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$source = @"
using System;
using System.Runtime.InteropServices;

public static class WorkBillsNativeDialogs
{
    [DllImport("user32.dll")]
    private static extern bool SetProcessDPIAware();

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool BringWindowToTop(IntPtr hWnd);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetWindowPos(
        IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

    private static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
    private const int SW_SHOW = 5;
    private const uint SWP_NOMOVE = 0x0002;
    private const uint SWP_NOSIZE = 0x0001;
    private const uint SWP_SHOWWINDOW = 0x0040;

    public static void InitDpi()
    {
        try { SetProcessDPIAware(); } catch { }
    }

    public static void ForceOwnerVisibleAndForeground(IntPtr hwnd)
    {
        // First ShowWindow call may consume STARTF_USESHOWWINDOW (SW_HIDE) from parent process;
        // calling SW_SHOW twice + SetWindowPos(HWND_TOPMOST) guarantees visibility in front of browsers.
        ShowWindow(hwnd, SW_SHOW);
        ShowWindow(hwnd, SW_SHOW);
        SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW);
        BringWindowToTop(hwnd);
        SetForegroundWindow(hwnd);
    }

    [ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")]
    private class FileOpenDialogCoClass { }

    [ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IFileOpenDialog
    {
        [PreserveSig] int Show(IntPtr hwndOwner);
        void SetFileTypes(uint cFileTypes, IntPtr rgFilterSpec);
        void SetFileTypeIndex(uint iFileType);
        void GetFileTypeIndex(out uint piFileType);
        void Advise(IntPtr pfde, out uint pdwCookie);
        void Unadvise(uint dwCookie);
        void SetOptions(uint fos);
        void GetOptions(out uint pfos);
        void SetDefaultFolder(IShellItem psi);
        void SetFolder(IShellItem psi);
        void GetFolder(out IShellItem ppsi);
        void GetCurrentSelection(out IShellItem ppsi);
        void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string pszName);
        void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string pszName);
        void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string pszTitle);
        void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string pszText);
        void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string pszLabel);
        void GetResult(out IShellItem ppsi);
        void AddPlace(IShellItem psi, int fdap);
        void SetDefaultExtension([MarshalAs(UnmanagedType.LPWStr)] string pszDefaultExtension);
        void Close(int hr);
        void SetClientGuid(ref Guid guid);
        void ClearClientData();
        void SetFilter(IntPtr pFilter);
        void GetResults(out IntPtr ppenum);
        void GetSelectedItems(out IntPtr ppsai);
    }

    [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IShellItem
    {
        void BindToHandler(IntPtr pbc, ref Guid bhid, ref Guid riid, out IntPtr ppv);
        void GetParent(out IShellItem ppsi);
        void GetDisplayName(uint sigdnName, [MarshalAs(UnmanagedType.LPWStr)] out string ppszName);
        void GetAttributes(uint sfgaoMask, out uint psfgaoAttribs);
        void Compare(IShellItem psi, uint hint, out int piOrder);
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
    private static extern void SHCreateItemFromParsingName(
        [MarshalAs(UnmanagedType.LPWStr)] string pszPath, IntPtr pbc, ref Guid riid, out IShellItem ppv);

    private const uint FOS_PICKFOLDERS = 0x00000020;
    private const uint FOS_FORCEFILESYSTEM = 0x00000040;
    private const uint FOS_PATHMUSTEXIST = 0x00000800;
    private const uint SIGDN_FILESYSPATH = 0x80058000;

    public static string PickFolder(IntPtr owner, string title, string initialDir)
    {
        IFileOpenDialog dlg = (IFileOpenDialog)new FileOpenDialogCoClass();
        try
        {
            uint opts;
            dlg.GetOptions(out opts);
            dlg.SetOptions(opts | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST);
            if (!string.IsNullOrEmpty(title)) dlg.SetTitle(title);
            dlg.SetOkButtonLabel("Select Folder");

            if (!string.IsNullOrEmpty(initialDir) && System.IO.Directory.Exists(initialDir))
            {
                try
                {
                    Guid iid = typeof(IShellItem).GUID;
                    IShellItem start;
                    SHCreateItemFromParsingName(initialDir, IntPtr.Zero, ref iid, out start);
                    dlg.SetFolder(start);
                }
                catch { }
            }

            int hr = dlg.Show(owner);
            if (hr != 0) return null;

            IShellItem result;
            dlg.GetResult(out result);
            string path;
            result.GetDisplayName(SIGDN_FILESYSPATH, out path);
            return path;
        }
        finally
        {
            Marshal.ReleaseComObject(dlg);
        }
    }
}
"@

Add-Type -TypeDefinition $source -Language CSharp

if ($CompileOnly) {
  Write-Output "compiled"
  exit 0
}

[WorkBillsNativeDialogs]::InitDpi()

Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Application]::EnableVisualStyles()

$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true
$owner.ShowInTaskbar = $false
$owner.FormBorderStyle = 'None'
$owner.Opacity = 0.01
$owner.StartPosition = 'CenterScreen'
$owner.Size = New-Object System.Drawing.Size(1, 1)
$owner.Show()
[WorkBillsNativeDialogs]::ForceOwnerVisibleAndForeground($owner.Handle)
$owner.Activate()

try {
  if ($Mode -eq "folder") {
    $dlgTitle = if ($Title) { $Title } else { "Select WorkBills Storage Folder" }
    $picked = [WorkBillsNativeDialogs]::PickFolder($owner.Handle, $dlgTitle, $InitialDir)
    if ($picked) { Write-Output $picked }
  }
  elseif ($Mode -eq "logo") {
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.AutoUpgradeEnabled = $true
    $dlg.Title = if ($Title) { $Title } else { "Select Logo Image" }
    $dlg.Filter = "Images (*.png;*.jpg;*.jpeg;*.svg;*.webp;*.ico;*.bmp)|*.png;*.jpg;*.jpeg;*.svg;*.webp;*.ico;*.bmp|All Files (*.*)|*.*"
    if ($InitialDir -and (Test-Path $InitialDir)) { $dlg.InitialDirectory = $InitialDir }
    if ($dlg.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) {
      Write-Output $dlg.FileName
    }
    $dlg.Dispose()
  }
  elseif ($Mode -eq "save-html" -or $Mode -eq "save-pdf" -or $Mode -eq "save-json") {
    $dlg = New-Object System.Windows.Forms.SaveFileDialog
    $dlg.AutoUpgradeEnabled = $true
    $isPdf = ($Mode -eq "save-pdf")
    $isJson = ($Mode -eq "save-json")
    $dlg.Title = if ($Title) { $Title } elseif ($isPdf) { "Export Bill as PDF" } elseif ($isJson) { "Export JSON Backup" } else { "Export Bill as HTML" }
    $dlg.Filter = if ($isPdf) { "PDF Document (*.pdf)|*.pdf" } elseif ($isJson) { "JSON Backup (*.json)|*.json" } else { "HTML Document (*.html)|*.html" }
    $dlg.DefaultExt = if ($isPdf) { "pdf" } elseif ($isJson) { "json" } else { "html" }
    if ($DefaultFileName) { $dlg.FileName = $DefaultFileName }
    if ($InitialDir -and (Test-Path $InitialDir)) { $dlg.InitialDirectory = $InitialDir }
    if ($dlg.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) {
      Write-Output $dlg.FileName
    }
    $dlg.Dispose()
  }
  elseif ($Mode -eq "open-json") {
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.AutoUpgradeEnabled = $true
    $dlg.Title = if ($Title) { $Title } else { "Import JSON Backup" }
    $dlg.Filter = "JSON Files (*.json)|*.json|All Files (*.*)|*.*"
    if ($InitialDir -and (Test-Path $InitialDir)) { $dlg.InitialDirectory = $InitialDir }
    if ($dlg.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) {
      Write-Output $dlg.FileName
    }
    $dlg.Dispose()
  }
}
finally {
  $owner.Close()
  $owner.Dispose()
}
