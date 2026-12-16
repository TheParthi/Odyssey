import java.util.*;

class Solution {
    private int prec(char c) {
        switch (c) {
            case '+': case '-': return 1;
            case '*': case '/': return 2;
            case '^': return 3;
            default: return 0;
        }
    }

    private String convert(String e) {
        int depth = 0, cut = -1;
        for (int k = 0; k < e.length(); k++) {
            char ch = e.charAt(k);
            if (ch == '(') depth++;
            else if (ch == ')') depth--;
            int p = prec(ch);
            if (depth == 0 && p > 0) {
                if (cut < 0 || p < prec(e.charAt(cut)) || (p == prec(e.charAt(cut)) && ch != '^')) cut = k;
            }
        }
        if (cut >= 0) return convert(e.substring(0, cut)) + convert(e.substring(cut + 1)) + e.charAt(cut);
        if (!e.isEmpty() && e.charAt(0) == '(') return convert(e.substring(1, e.length() - 1));
        return e;
    }

    public String solve(String s) {
        return convert(s);
    }
}
