import java.util.*;

class Solution {
    private static class Video { String text; int views, likes, dislikes; Video(String t) { text = t; } }
    private final Map<Integer, Video> videos = new HashMap<>();
    private final PriorityQueue<Integer> free = new PriorityQueue<>();
    private int nextId = 0;

    public Solution() {
    }

    public int upload(String a1) {
        int id = free.isEmpty() ? nextId++ : free.poll();
        videos.put(id, new Video(a1));
        return id;
    }

    public String watch(int a1, int a2, int a3) {
        Video v = videos.get(a1);
        if (v == null) return "-1";
        v.views++;
        int end = Math.min(a3, v.text.length() - 1) + 1;
        if (a2 >= end) return "";
        return v.text.substring(a2, end);
    }

    public void like(int a1) {
        Video v = videos.get(a1);
        if (v != null) v.likes++;
    }

    public void dislike(int a1) {
        Video v = videos.get(a1);
        if (v != null) v.dislikes++;
    }

    public int[] likes(int a1) {
        Video v = videos.get(a1);
        if (v == null) return new int[] { -1 };
        return new int[] { v.likes, v.dislikes };
    }

    public int views(int a1) {
        Video v = videos.get(a1);
        return v == null ? -1 : v.views;
    }

    public void remove(int a1) {
        if (videos.remove(a1) != null) free.add(a1);
    }
}
