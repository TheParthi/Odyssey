string solve(string& num) {
    long long n = stoll(num);
    ostringstream ss;
    ss << uppercase << hex << n;
    string h = ss.str();
    string out;
    for (size_t i = 0; i < h.size(); i++) {
        char c = h[i];
        if (c == '0') out += 'O';
        else if (c == '1') out += 'I';
        else if (c >= 'A' && c <= 'F') out += c;
        else return "ERROR";
    }
    return out;
}
