string solve(string& text) {
    string screen = "";
    for (size_t i = 0; i < text.size(); i++) screen = screen + text[i];
    screen = screen + "\n";
    return screen;
}
