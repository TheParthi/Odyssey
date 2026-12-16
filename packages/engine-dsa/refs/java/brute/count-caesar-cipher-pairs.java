class Solution {
    public int solve(String[] words) {
        int count = 0;
        for (int i = 0; i < words.length; i++) {
            for (int j = i + 1; j < words.length; j++) {
                int shift = (words[j].charAt(0) - words[i].charAt(0) + 26) % 26;
                boolean same = true;
                for (int p = 1; p < words[i].length(); p++) {
                    if ((words[j].charAt(p) - words[i].charAt(p) + 26) % 26 != shift) same = false;
                }
                if (same) count++;
            }
        }
        return count;
    }
}
