class Solution {
    public int solve(String[] words) {
        int best = 0;
        for (int i = 0; i < words.length; i++) {
            for (int j = i + 1; j < words.length; j++) {
                boolean shared = false;
                for (char ch : words[i].toCharArray()) if (words[j].indexOf(ch) >= 0) shared = true;
                int p = words[i].length() * words[j].length();
                if (!shared && p > best) best = p;
            }
        }
        return best;
    }
}
