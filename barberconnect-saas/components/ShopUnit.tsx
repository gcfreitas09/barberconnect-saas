import React, { useEffect, useState } from 'react';
import { User, Barbershop, UserRole } from '../types';
import { api } from '../services/mockService';
import { Icons } from '../constants';
import { Button } from './Button';

interface ShopUnitProps {
  user: User;
  onJoin?: () => void;
}

const isVideo = (url: string) => url.startsWith('data:video') || url.endsWith('.mp4');

export const ShopUnit: React.FC<ShopUnitProps> = ({ user, onJoin }) => {
  const [shops, setShops] = useState<Barbershop[]>([]);
  const [currentShop, setCurrentShop] = useState<Barbershop | null>(null);
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<User[]>([]);

  useEffect(() => {
    fetchData();
  }, [user.barbershopId]);

  const fetchData = async () => {
    setLoading(true);
    if (user.barbershopId) {
        // Barbeiro já tem uma unidade
        const [shopData, teamData] = await Promise.all([
            api.getShopById(user.barbershopId),
            api.getShopTeam(user.barbershopId)
        ]);
        setCurrentShop(shopData);
        setTeam(teamData);
    } else {
        // Barbeiro sem unidade, listar disponíveis
        const allShops = await api.getBarbershops();
        setShops(allShops);
    }
    setLoading(false);
  };

  const handleJoin = async (shopId: string) => {
      const success = await api.joinBarbershop(user.id, shopId);
      if (success) {
          alert("Solicitação enviada com sucesso! Aguarde aprovação do dono.");
          // Chama a função passada pelo App.tsx para atualizar o usuário globalmente
          if (onJoin) onJoin(); 
      } else {
          alert("Erro ao solicitar entrada.");
      }
  };

  if (loading) return <div className="text-center py-20 text-zinc-500">Carregando informações...</div>;

  // VIEW 1: Barbeiro JÁ TEM unidade
  if (currentShop) {
      return (
          <div className="max-w-4xl mx-auto animate-fade-in pb-10">
              <div className="bg-zinc-800 rounded-2xl border border-zinc-700 overflow-hidden shadow-2xl">
                  <div className="h-48 sm:h-64 overflow-hidden relative bg-zinc-700">
                      {currentShop.images && currentShop.images.length > 0 ? (
                          isVideo(currentShop.images[0]) ? (
                              <video src={currentShop.images[0]} className="w-full h-full object-cover" muted autoPlay loop />
                          ) : (
                              <img src={currentShop.images[0]} className="w-full h-full object-cover" alt={currentShop.name} />
                          )
                      ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-500"><Icons.Scissor className="w-12 h-12" /></div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent"></div>
                      <div className="absolute bottom-6 left-6">
                          <h1 className="text-3xl font-bold text-white mb-1">{currentShop.name}</h1>
                          <p className="text-zinc-300 flex items-center gap-1"><Icons.MapPin className="w-4 h-4 text-barber-gold" /> {currentShop.address}</p>
                      </div>
                  </div>
                  
                  <div className="p-6 sm:p-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div>
                              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                  <Icons.Scissor className="w-5 h-5 text-barber-gold" /> Sobre a Unidade
                              </h3>
                              <p className="text-zinc-400 leading-relaxed whitespace-pre-line mb-6">
                                  {currentShop.description || "Sem descrição disponível."}
                              </p>
                              <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-700/50">
                                  <p className="text-sm text-zinc-500 mb-1">Status do seu Vínculo</p>
                                  <div className="flex items-center gap-2">
                                      <span className={`w-2.5 h-2.5 rounded-full ${user.isVerified ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`}></span>
                                      <span className={`font-bold ${user.isVerified ? 'text-green-400' : 'text-yellow-400'}`}>
                                          {user.isVerified ? 'Ativo e Confirmado' : 'Aguardando Aprovação do Dono'}
                                      </span>
                                  </div>
                              </div>
                          </div>
                          
                          <div>
                              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                  <Icons.Users className="w-5 h-5 text-barber-gold" /> Equipe ({team.length})
                              </h3>
                              <div className="space-y-3">
                                  {team.map(member => (
                                      <div key={member.id} className="flex items-center gap-3 p-3 bg-zinc-900 rounded-lg border border-zinc-700/50">
                                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${member.role === UserRole.SHOP_OWNER ? 'bg-purple-900/30 text-purple-400' : 'bg-zinc-700 text-zinc-400'}`}>
                                              <Icons.User className="w-5 h-5" />
                                          </div>
                                          <div>
                                              <p className="text-sm font-bold text-white">{member.name}</p>
                                              <p className="text-xs text-zinc-500">{member.role === UserRole.SHOP_OWNER ? 'Dono' : 'Barbeiro'}</p>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  // VIEW 2: Barbeiro SEM unidade (Listagem para entrar)
  return (
      <div className="max-w-6xl mx-auto animate-fade-in pb-10">
          <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-white mb-2">Encontre sua Barbearia</h1>
              <p className="text-zinc-400">Você ainda não está vinculado a nenhuma unidade. Selecione uma abaixo para solicitar entrada.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {shops.map(shop => (
                  <div key={shop.id} className="bg-zinc-800 rounded-xl overflow-hidden border border-zinc-700 hover:border-barber-gold transition group">
                      <div className="h-40 bg-zinc-700 relative overflow-hidden">
                          {shop.images && shop.images.length > 0 ? (
                               isVideo(shop.images[0]) ? <video src={shop.images[0]} className="w-full h-full object-cover" muted /> : <img src={shop.images[0]} className="w-full h-full object-cover" />
                          ) : (
                               <div className="w-full h-full flex items-center justify-center text-zinc-500"><Icons.Scissor className="w-10 h-10" /></div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                              <span className="text-white font-bold text-sm tracking-widest uppercase border border-white px-4 py-2 rounded">Ver Unidade</span>
                          </div>
                      </div>
                      <div className="p-5">
                          <h3 className="text-xl font-bold text-white mb-1">{shop.name}</h3>
                          <p className="text-sm text-zinc-400 flex items-center gap-1 mb-4 h-10"><Icons.MapPin className="w-4 h-4 flex-shrink-0" /> {shop.address}</p>
                          <Button onClick={() => handleJoin(shop.id)} fullWidth>Solicitar Vínculo</Button>
                      </div>
                  </div>
              ))}
              {shops.length === 0 && (
                  <div className="col-span-full py-12 text-center text-zinc-500 border-2 border-dashed border-zinc-700 rounded-xl">
                      Nenhuma barbearia cadastrada no sistema.
                  </div>
              )}
          </div>
      </div>
  );
};