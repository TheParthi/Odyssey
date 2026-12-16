import java.util.*;

class Solution {
    private List<TreeMap<String, Integer>> kids = new ArrayList<>();
    private List<StringBuilder> content = new ArrayList<>();

    public Solution() {
        kids.add(new TreeMap<>());
        content.add(null);
    }

    private int walk(String path) {
        int node = 0;
        for (String name : path.split("/")) {
            if (name.isEmpty()) continue;
            Integer nx = kids.get(node).get(name);
            if (nx == null) { nx = kids.size(); kids.get(node).put(name, nx); kids.add(new TreeMap<>()); content.add(null); }
            node = nx;
        }
        return node;
    }

    public void mkdir(String a1) {
        walk(a1);
    }

    public void add(String a1, String a2) {
        int node = walk(a1);
        if (content.get(node) == null) content.set(node, new StringBuilder());
        content.get(node).append(a2);
    }

    public String[] ls(String a1) {
        int node = walk(a1);
        if (content.get(node) != null) return new String[] { a1.substring(a1.lastIndexOf('/') + 1) };
        return kids.get(node).keySet().toArray(new String[0]);
    }

    public String read(String a1) {
        StringBuilder c = content.get(walk(a1));
        return c == null ? null : c.toString();
    }
}
