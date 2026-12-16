import java.util.*;

class Solution {
    private boolean oneApart(String a, String b) {
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            char other = i < b.length() ? b.charAt(i) : 0;
            if (a.charAt(i) != other) diff++;
        }
        return diff == 1;
    }

    public String[][] solve(String startWord, String targetWord, String[] wordList) {
        Set<String> used = new HashSet<>();
        used.add(startWord);
        List<List<String>> layer = new ArrayList<>();
        layer.add(new ArrayList<>(List.of(startWord)));
        List<List<String>> found = new ArrayList<>();
        while (!layer.isEmpty() && found.isEmpty()) {
            List<List<String>> nextLayer = new ArrayList<>();
            List<String> usedNow = new ArrayList<>();
            for (List<String> path : layer) {
                String last = path.get(path.size() - 1);
                for (String other : wordList) {
                    if (used.contains(other) || !oneApart(last, other)) continue;
                    List<String> longer = new ArrayList<>(path);
                    longer.add(other);
                    if (other.equals(targetWord)) found.add(longer);
                    nextLayer.add(longer);
                    usedNow.add(other);
                }
            }
            used.addAll(usedNow);
            layer = nextLayer;
        }
        found.sort((a, b) -> String.join(" ", a).compareTo(String.join(" ", b)));
        String[][] out = new String[found.size()][];
        for (int i = 0; i < out.length; i++) out[i] = found.get(i).toArray(new String[0]);
        return out;
    }
}
