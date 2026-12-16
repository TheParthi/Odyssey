string solve(string& line) {
    string stream = line + "\n";
    size_t end = stream.find('\n');
    return stream.substr(0, end) + "\n";
}
