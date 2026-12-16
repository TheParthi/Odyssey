static void greet(string& screen, const string& text) {
    screen += text + "\n";
}

string solve(string& text) {
    string screen;
    greet(screen, text);
    return screen;
}
