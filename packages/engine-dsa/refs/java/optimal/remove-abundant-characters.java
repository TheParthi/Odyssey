class Solution {
    public String solve(String s, int k) {
        int[] cnt = new int[26];
        for (char c : s.toCharArray()) cnt[c - 'a']++;
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray()) if (cnt[c - 'a'] < k) sb.append(c);
        return sb.toString();
    }
}
