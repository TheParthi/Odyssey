static void greet(const string& text, string& screen) {
    for (char ch : text) screen += ch;
    screen += '\n';
}

string solve(string& text) {
    string screen;
    greet(text, screen);
    return screen;
}
