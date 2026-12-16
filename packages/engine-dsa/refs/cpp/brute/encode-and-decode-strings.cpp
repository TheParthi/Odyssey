class Codec {
public:
    string encode(const vector<string>& list) {
        string out;
        for (const string& item : list) {
            for (unsigned char ch : item) {
                char buf[8];
                snprintf(buf, sizeof(buf), "%03d", (int)ch);
                out += buf;
            }
            out += '|';
        }
        return out;
    }

    vector<string> decode(const string& text) {
        vector<string> parts;
        string piece;
        for (char ch : text) {
            if (ch == '|') {
                string word;
                for (size_t k = 0; k < piece.size(); k += 3) {
                    word += (char)stoi(piece.substr(k, 3));
                }
                parts.push_back(word);
                piece.clear();
            } else {
                piece += ch;
            }
        }
        return parts;
    }
};

vector<string> solve(vector<string>& strs) {
    Codec codec;
    string encoded = codec.encode(strs);
    return codec.decode(encoded);
}
