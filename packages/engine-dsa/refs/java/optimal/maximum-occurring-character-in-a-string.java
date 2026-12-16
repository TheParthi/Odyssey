class Solution {
    public String solve(String s) {
        int[] counts = new int[26];
        for (int i = 0; i < s.length(); i++) counts[s.charAt(i) - 'a']++;
        int best = 0;
        for (int c = 1; c < 26; c++) if (counts[c] > counts[best]) best = c;
        return String.valueOf((char) ('a' + best));
    }
}
