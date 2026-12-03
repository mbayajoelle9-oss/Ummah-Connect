import { Tabs } from 'expo-router';

const tabs = [['index', 'Accueil'], ['activites', 'Activités'], ['messages', 'Messages'], ['assistance', 'Assistance'], ['profil', 'Profil']] as const;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#064E3B', headerStyle: { backgroundColor: '#064E3B' }, headerTintColor: '#FAF9F6' }}>
      {tabs.map(([name, title]) => <Tabs.Screen key={name} name={name} options={{ title }} />)}
    </Tabs>
  );
}
