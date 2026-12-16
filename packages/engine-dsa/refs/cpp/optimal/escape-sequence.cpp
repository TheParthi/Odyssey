static void appendUtf8(string& out, unsigned cp) {
    if (cp < 0x80) out += (char)cp;
    else if (cp < 0x800) { out += (char)(0xC0 | (cp >> 6)); out += (char)(0x80 | (cp & 0x3F)); }
    else if (cp < 0x10000) { out += (char)(0xE0 | (cp >> 12)); out += (char)(0x80 | ((cp >> 6) & 0x3F)); out += (char)(0x80 | (cp & 0x3F)); }
    else { out += (char)(0xF0 | (cp >> 18)); out += (char)(0x80 | ((cp >> 12) & 0x3F)); out += (char)(0x80 | ((cp >> 6) & 0x3F)); out += (char)(0x80 | (cp & 0x3F)); }
}

string solve(string& literal) {
    string out;
    size_t i = 0, n = literal.size();
    while (i < n) {
        unsigned char c = literal[i];
        if (c == '"' || c < 0x20) abort();
        if (c != '\\') { out += (char)c; i++; continue; }
        if (i + 1 >= n) abort();
        char e = literal[i + 1];
        i += 2;
        switch (e) {
            case '"': out += '"'; break;
            case '\\': out += '\\'; break;
            case '/': out += '/'; break;
            case 'b': out += '\b'; break;
            case 'f': out += '\f'; break;
            case 'n': out += '\n'; break;
            case 'r': out += '\r'; break;
            case 't': out += '\t'; break;
            case 'u': {
                if (i + 4 > n) abort();
                unsigned cp = stoul(literal.substr(i, 4), nullptr, 16);
                i += 4;
                if (cp >= 0xD800 && cp < 0xDC00 && i + 6 <= n && literal[i] == '\\' && literal[i + 1] == 'u') {
                    unsigned lo = stoul(literal.substr(i + 2, 4), nullptr, 16);
                    if (lo >= 0xDC00 && lo < 0xE000) { cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00); i += 6; }
                }
                appendUtf8(out, cp);
                break;
            }
            default: abort();
        }
    }
    string printed = out;
    return printed;
}
