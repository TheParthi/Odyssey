struct ShowBase {
    virtual ~ShowBase() {}
    virtual string show() const { return "Base show() ran"; }
};

struct ShowDerived : ShowBase {
    string show() const override { return "Derived show() ran"; }
};

string solve(vector<string>& kinds) {
    string out;
    for (size_t i = 0; i < kinds.size(); i++) {
        ShowBase b;
        ShowDerived d;
        const ShowBase& ref = kinds[i] == "Derived" ? static_cast<const ShowBase&>(d) : b;
        if (i > 0) out += '\n';
        out += ref.show();
    }
    return out;
}
