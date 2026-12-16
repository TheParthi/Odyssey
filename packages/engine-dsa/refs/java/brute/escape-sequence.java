class Solution {
    public String solve(String literal) {
        String printed = "";
        int i = 0;
        while (i < literal.length()) {
            char c = literal.charAt(i);
            if (c != '\\') {
                printed = printed + c;
                i = i + 1;
            } else if (literal.charAt(i + 1) == 'n') {
                printed = printed + "\n";
                i = i + 2;
            } else if (literal.charAt(i + 1) == 't') {
                printed = printed + "\t";
                i = i + 2;
            } else {
                printed = printed + literal.charAt(i + 1);
                i = i + 2;
            }
        }
        return printed;
    }
}
