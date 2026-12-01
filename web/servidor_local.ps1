# Multithreaded Zero-Dependency HTTP/1.1 Server for Album Experimental Web
# Uses Windows built-in .NET TcpListener (NO Admin / NO Python / NO Node required!)
param([int]$Port = 8080)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$csharp = @"
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;

public class AlbumFastServer {
    private static readonly Dictionary<string, string> Mimes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) {
        { ".html", "text/html; charset=utf-8" },
        { ".css",  "text/css; charset=utf-8" },
        { ".js",   "application/javascript; charset=utf-8" },
        { ".json", "application/json; charset=utf-8" },
        { ".csv",  "text/csv; charset=utf-8" },
        { ".png",  "image/png" },
        { ".jpg",  "image/jpeg" },
        { ".jpeg", "image/jpeg" },
        { ".svg",  "image/svg+xml" },
        { ".glb",  "model/gltf-binary" },
        { ".gltf", "model/gltf+json" },
        { ".ogg",  "audio/ogg" },
        { ".mp3",  "audio/mpeg" },
        { ".m4a",  "audio/mp4" },
        { ".wav",  "audio/wav" },
        { ".ico",  "image/x-icon" },
        { ".otf",  "font/otf" },
        { ".ttf",  "font/ttf" },
        { ".woff", "font/woff" },
        { ".woff2","font/woff2" }
    };

    private readonly string _root;
    private readonly int _port;

    public AlbumFastServer(string root, int port) {
        _root = Path.GetFullPath(root);
        _port = port;
    }

    public void Run() {
        TcpListener listener = new TcpListener(IPAddress.Any, _port);
        listener.Server.SetSocketOption(SocketOptionLevel.Socket, SocketOptionName.ReuseAddress, true);
        listener.Start(128);
        Console.WriteLine("LISTENING_OK http://127.0.0.1:" + _port + "/");
        try {
            while (true) {
                TcpClient client = listener.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(_ => HandleClient(client));
            }
        } finally {
            listener.Stop();
        }
    }

    private void HandleClient(TcpClient client) {
        try {
            client.ReceiveTimeout = 15000;
            client.SendTimeout = 60000;
            using (client)
            using (NetworkStream stream = client.GetStream())
            using (StreamReader reader = new StreamReader(stream, Encoding.ASCII, false, 2048, true)) {
                string reqLine = reader.ReadLine();
                if (string.IsNullOrWhiteSpace(reqLine)) return;
                while (true) {
                    string h = reader.ReadLine();
                    if (string.IsNullOrEmpty(h)) break;
                }

                string[] parts = reqLine.Split(' ');
                string method = parts.Length > 0 ? parts[0] : "GET";
                string rawUrl = parts.Length > 1 ? parts[1] : "/";
                int q = rawUrl.IndexOf('?');
                string cleanPath = q >= 0 ? rawUrl.Substring(0, q) : rawUrl;
                string decoded = Uri.UnescapeDataString(cleanPath).TrimStart('/');
                if (string.IsNullOrEmpty(decoded) || decoded.EndsWith("/")) decoded += "index.html";

                string combined = Path.GetFullPath(Path.Combine(_root, decoded.Replace('/', Path.DirectorySeparatorChar)));
                if (!combined.StartsWith(_root, StringComparison.OrdinalIgnoreCase)) {
                    WriteError(stream, 403, "Forbidden");
                    return;
                }

                if (Directory.Exists(combined)) {
                    string loc = cleanPath.TrimEnd('/') + "/";
                    byte[] redir = Encoding.ASCII.GetBytes(
                        "HTTP/1.1 302 Found\r\nLocation: " + loc + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                    );
                    stream.Write(redir, 0, redir.Length);
                    stream.Flush();
                    return;
                }

                if (File.Exists(combined)) {
                    string ext = Path.GetExtension(combined);
                    string ct;
                    if (!Mimes.TryGetValue(ext, out ct)) ct = "application/octet-stream";
                    byte[] data = File.ReadAllBytes(combined);
                    bool isCode = ext.Equals(".html", StringComparison.OrdinalIgnoreCase)
                        || ext.Equals(".js", StringComparison.OrdinalIgnoreCase)
                        || ext.Equals(".css", StringComparison.OrdinalIgnoreCase)
                        || ext.Equals(".json", StringComparison.OrdinalIgnoreCase);
                    string cacheHdr = isCode
                        ? "Cache-Control: no-store, no-cache, must-revalidate, max-age=0\r\nPragma: no-cache\r\nExpires: 0\r\n"
                        : "Cache-Control: public, max-age=3600\r\n";
                    string hdr = "HTTP/1.1 200 OK\r\n"
                        + "Content-Type: " + ct + "\r\n"
                        + "Content-Length: " + data.Length + "\r\n"
                        + "Access-Control-Allow-Origin: *\r\n"
                        + cacheHdr
                        + "Connection: close\r\n\r\n";
                    byte[] hb = Encoding.ASCII.GetBytes(hdr);
                    stream.Write(hb, 0, hb.Length);
                    if (method != "HEAD" && data.Length > 0) {
                        stream.Write(data, 0, data.Length);
                    }
                    stream.Flush();
                } else {
                    WriteError(stream, 404, "404 Not Found: " + decoded);
                }
            }
        } catch {
            // Ignora desconexoes abruptas do browser
        }
    }

    private void WriteError(NetworkStream stream, int code, string msg) {
        byte[] body = Encoding.UTF8.GetBytes(msg);
        string status = code == 404 ? "404 Not Found" : "403 Forbidden";
        byte[] hdr = Encoding.ASCII.GetBytes(
            "HTTP/1.1 " + status + "\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: " + body.Length + "\r\nConnection: close\r\n\r\n"
        );
        stream.Write(hdr, 0, hdr.Length);
        stream.Write(body, 0, body.Length);
        stream.Flush();
    }
}
"@

if (-not ([System.Management.Automation.PSTypeName]'AlbumFastServer').Type) {
    Add-Type -TypeDefinition $csharp -Language CSharp
}

Write-Host "=====================================================" -ForegroundColor Yellow
Write-Host "  ALBUM EXPERIMENTAL - Servidor Local" -ForegroundColor Green
Write-Host "  Inicio:          http://127.0.0.1:$Port/" -ForegroundColor Cyan
Write-Host "  Jogo:            http://127.0.0.1:$Port/versao-a/" -ForegroundColor White
Write-Host "  Sitio de Testes: http://127.0.0.1:$Port/sandbox/" -ForegroundColor White
Write-Host "  Fecha esta janela para parar o servidor." -ForegroundColor Gray
Write-Host "=====================================================" -ForegroundColor Yellow

$srv = New-Object AlbumFastServer($root, $Port)
$srv.Run()
