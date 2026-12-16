string solve(string& line) {
    string stream = line + "\n";
    string out;
    size_t i = 0;
    while (stream[i] != '\n') {
        out += stream[i];
        i++;
    }
    return out + "\n";
}
