class Solution {
    public int solve(String[] words) {
        int count = 0;
        for (int i = 0; i < words.length; i++) {
            for (int j = i + 1; j < words.length; j++) {
                int[] freq = new int[26];
                for (char ch : (words[i] + words[j]).toCharArray()) freq[ch - 'a']++;
                int odd = 0;
                for (int f : freq) if (f % 2 == 1) odd++;
                if (odd <= 1) count++;
            }
        }
        return count;
    }
}
