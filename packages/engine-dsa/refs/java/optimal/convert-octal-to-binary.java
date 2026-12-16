class Solution {
    public String solve(String s) {
        String[] codes = {"000", "001", "010", "011", "100", "101", "110", "111"};
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) out.append(codes[s.charAt(i) - '0']);
        return out.toString();
    }
}
