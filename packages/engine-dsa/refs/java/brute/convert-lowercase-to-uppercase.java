class Solution {
    public String solve(String ch) {
        String lower = "abcdefghijklmnopqrstuvwxyz", upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (int i = 0; i < lower.length(); i++)
            if (String.valueOf(lower.charAt(i)).equals(ch)) return String.valueOf(upper.charAt(i));
        return ch;
    }
}
