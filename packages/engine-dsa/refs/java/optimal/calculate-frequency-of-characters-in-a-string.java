class Solution {
    public String solve(String s) {
        int[] counts = new int[26];
        for (int i = 0; i < s.length(); i++) counts[s.charAt(i) - 'a']++;
        StringBuilder sb = new StringBuilder();
        for (int c = 0; c < 26; c++) {
            if (counts[c] > 0) {
                if (sb.length() > 0) sb.append(' ');
                sb.append((char) ('a' + c)).append(counts[c]);
            }
        }
        return sb.toString();
    }
}
