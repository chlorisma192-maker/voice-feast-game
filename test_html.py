from http.server import HTTPServer, SimpleHTTPRequestHandler
import sys

class RequestHandler(SimpleHTTPRequestHandler):
    pass

if __name__ == '__main__':
    port = 8000
    server_address = ('', port)
    httpd = HTTPServer(server_address, RequestHandler)
    httpd.serve_forever()
