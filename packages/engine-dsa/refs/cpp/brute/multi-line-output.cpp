string solve(vector<string>& lines) {
    string screen = "";
    for (size_t i = 0; i < lines.size(); i++) {
        screen = screen + lines[i];
        screen = screen + "\n";
    }
    return screen;
}
