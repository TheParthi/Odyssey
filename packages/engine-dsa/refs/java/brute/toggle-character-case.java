class Solution {
    public String solve(String ch) {
        String lower = "abcdefghijklmnopqrstuvwxyz";
        String upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (int k = 0; k < 26; k++) {
            if (String.valueOf(lower.charAt(k)).equals(ch)) return String.valueOf(upper.charAt(k));
            if (String.valueOf(upper.charAt(k)).equals(ch)) return String.valueOf(lower.charAt(k));
        }
        return ch;
    }
}
