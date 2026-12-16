string solve(string color) {
    string hex = "0123456789abcdef";
    string out = "#";
    for (int p = 1; p < 7; p += 2) {
        int value = stoi(color.substr(p, 2), nullptr, 16);
        int d = (value + 8) / 17;
        out += hex[d];
        out += hex[d];
    }
    return out;
}
