static bool isGood(int num) {
    string text = to_string(num);
    bool up = true, down = true;
    for (size_t i = 1; i < text.size(); i++) {
        if (text[i] <= text[i - 1]) up = false;
        if (text[i] >= text[i - 1]) down = false;
    }
    return up || down;
}

int solve(int l, int r) {
    int count = 0;
    for (int x = l; x <= r; x++) {
        int sum = 0;
        for (int t = x; t > 0; t /= 10) sum += t % 10;
        if (isGood(x) || isGood(sum)) count++;
    }
    return count;
}
