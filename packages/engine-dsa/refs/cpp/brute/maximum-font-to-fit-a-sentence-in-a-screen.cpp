static int fontWidth(int fontSize, char ch) {
    int factor = 1 + (ch - 'a') % 3;
    return (fontSize * factor + 1) / 2;
}

static int fontHeight(int fontSize) {
    return fontSize + 2;
}

int solve(string& text, int w, int h, vector<int>& fonts) {
    for (int i = (int) fonts.size() - 1; i >= 0; i--) {
        int f = fonts[i];
        int height = fontHeight(f);
        long long width = 0;
        for (char ch : text) {
            width += fontWidth(f, ch);
        }
        if (height <= h && width <= w) {
            return f;
        }
    }
    return -1;
}
