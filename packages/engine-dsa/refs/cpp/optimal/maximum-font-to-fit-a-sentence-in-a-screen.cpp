static long long fontWidth(long long fontSize, char ch) {
    long long x = fontSize * (1 + ((int)ch - 97) % 3);
    long long y = x + 1;
    return y >= 0 ? y / 2 : -((-y + 1) / 2);
}

static bool fontFits(const string& text, int w, int h, int f) {
    if ((long long)f + 2 > h) return false;
    long long width = 0;
    for (char ch : text) {
        width += fontWidth(f, ch);
        if (width > w) return false;
    }
    return true;
}

int solve(string& text, int w, int h, vector<int>& fonts) {
    int lo = 0, hi = (int)fonts.size() - 1, best = -1;
    while (lo <= hi) {
        int mid = (lo + hi) / 2;
        if (fontFits(text, w, h, fonts[mid])) { best = fonts[mid]; lo = mid + 1; }
        else hi = mid - 1;
    }
    return best;
}
