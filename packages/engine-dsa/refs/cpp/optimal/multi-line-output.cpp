string solve(vector<string>& lines) {
    string screen;
    for (size_t i = 0; i < lines.size(); i++) {
        if (i) screen += "\n";
        screen += lines[i];
    }
    screen += "\n";
    return screen;
}
