import java.util.*;

class Solution {
    private final LinkedHashSet<String> dirs = new LinkedHashSet<>();
    private final LinkedHashMap<String, String> files = new LinkedHashMap<>();

    public Solution() {
        dirs.add("/");
    }

    public void mkdir(String a1) {
        String[] parts = a1.split("/", -1);
        for (int k = 2; k <= parts.length; k++) dirs.add(String.join("/", Arrays.copyOfRange(parts, 0, k)));
    }

    public void add(String a1, String a2) {
        files.put(a1, files.getOrDefault(a1, "") + a2);
    }

    public String[] ls(String a1) {
        if (files.containsKey(a1)) return new String[]{a1.substring(a1.lastIndexOf('/') + 1)};
        String prefix = a1.equals("/") ? "/" : a1 + "/";
        List<String> names = new ArrayList<>();
        List<String> all = new ArrayList<>(dirs);
        all.addAll(files.keySet());
        for (String p : all)
            if (p.length() > prefix.length() && p.startsWith(prefix) && !p.substring(prefix.length()).contains("/"))
                names.add(p.substring(prefix.length()));
        Collections.sort(names);
        return names.toArray(new String[0]);
    }

    public String read(String a1) {
        return files.get(a1);
    }
}
