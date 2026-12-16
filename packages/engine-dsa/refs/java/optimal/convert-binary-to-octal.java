class Solution {
    public String solve(String s) {
        StringBuilder out = new StringBuilder();
        int group = 0, weight = 1;
        for (int i = s.length() - 1; i >= 0; i--) {
            group += (s.charAt(i) - '0') * weight;
            weight *= 2;
            if (weight == 8 || i == 0) {
                out.append(group);
                group = 0;
                weight = 1;
            }
        }
        out.reverse();
        int start = 0;
        while (start < out.length() - 1 && out.charAt(start) == '0') start++;
        return out.substring(start);
    }
}
